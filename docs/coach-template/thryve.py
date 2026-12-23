#!/usr/bin/env python3
"""Lets an AI coach read a week from Thryve and save the next plan.

  thryve.py review FROM TO          what happened between two dates (YYYY-MM-DD)
  thryve.py exercises "TEXT"        find exercises and their ids
  thryve.py food 'JSON'             calories and macros for a list of foods
  thryve.py apply PLAN.json         preview a plan; add --yes to save it

Settings come from the .env file next to this script.
"""

import argparse
import datetime as dt
import json
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

LOCAL_HOSTS = {"localhost", "127.0.0.1", "::1"}
MAX_REVIEW_DAYS = 31
MAX_HISTORY_DAYS = 91


class CoachError(Exception):
    """A problem worth showing to the user without a stack trace."""


class NoRedirect(urllib.request.HTTPRedirectHandler):
    """Never follow a redirect: it would send the keys to another address."""

    def redirect_request(self, *args, **kwargs):
        return None


def load_env(path):
    if not path.exists():
        raise CoachError(f"{path} is missing. Copy .env.example to .env and fill it in.")
    values = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            values[key.strip()] = value.strip().strip("\"'")
    return values


class Thryve:
    def __init__(self, env):
        self.url = (env.get("THRYVE_URL") or "http://localhost:3000").rstrip("/")
        parts = urllib.parse.urlsplit(self.url)
        if parts.scheme != "https" and not (parts.scheme == "http" and parts.hostname in LOCAL_HOSTS):
            raise CoachError("THRYVE_URL must start with https:// unless Thryve runs on this computer.")
        self.headers = {"Content-Type": "application/json"}
        if env.get("API_KEY"):
            self.headers["X-API-Key"] = env["API_KEY"]
        if env.get("ADMIN_API_KEY"):
            self.headers["X-Admin-Key"] = env["ADMIN_API_KEY"]
        self.opener = urllib.request.build_opener(NoRedirect)

    def call(self, method, path, body=None, missing_ok=False):
        data = None if body is None else json.dumps(body).encode()
        request = urllib.request.Request(f"{self.url}/api{path}", data=data, headers=self.headers, method=method)
        try:
            # A sleeping free-plan server can take a while to answer.
            with self.opener.open(request, timeout=60) as response:
                raw = response.read()
        except urllib.error.HTTPError as error:
            if error.code == 404 and missing_ok:
                return None
            detail = error.read().decode(errors="replace")[:500]
            raise CoachError(f"{method} {path} failed ({error.code}): {detail}") from None
        except OSError as error:
            raise CoachError(f"Can't reach Thryve at {self.url}: {error}") from None
        if not raw:
            return None
        try:
            return json.loads(raw)["data"]
        except (ValueError, KeyError, TypeError):
            raise CoachError(f"{self.url} didn't answer like Thryve. Check THRYVE_URL.") from None


def parse_date(text):
    try:
        if len(text) != 10:
            raise ValueError
        return dt.date.fromisoformat(text)
    except ValueError:
        raise CoachError(f"{text!r} is not a date like 2027-01-31.") from None


def review(api, first, last):
    start, end, today = parse_date(first), parse_date(last), dt.date.today()
    if end < start or (end - start).days >= MAX_REVIEW_DAYS:
        raise CoachError(f"Choose a range of 1 to {MAX_REVIEW_DAYS} days, earliest date first.")

    days = []
    for offset in range((end - start).days + 1):
        date = (start + dt.timedelta(days=offset)).isoformat()
        workout = api.call("GET", f"/workout-sessions/day/{date}")
        workout.pop("selfieUrl", None)  # a private photo link the coach doesn't need
        for exercise in workout["exercises"]:
            exercise.pop("imageUrl", None)
        days.append({"date": date, "workout": workout, "meals": api.call("GET", f"/diet/days/{date}")})

    # Habit history always counts back from today.
    span = min(MAX_HISTORY_DAYS, max(1, (today - start).days + 1))
    habits = api.call("GET", "/habits")
    for habit in habits:
        history = api.call("GET", f"/habits/{habit['id']}/history?days={span}")
        habit["history"] = [day for day in history if first <= day["date"] <= last]

    return {
        "days": days,
        "habits": habits,
        "weights": [w for w in api.call("GET", f"/weight-logs?from={first}") if w["date"] <= last],
        "goal": api.call("GET", "/goal"),
        "profile": api.call("GET", "/profile", missing_ok=True),
    }


def find_exercises(api, text):
    query = urllib.parse.urlencode({"search": text, "limit": 20})
    return [{"id": e["id"], "name": e["name"]} for e in api.call("GET", f"/exercises?{query}")]


def describe_exercise(entry, name):
    cardio = entry.get("cardio")
    if cardio:
        return f"{name}: {cardio['minutes']:g} min"
    weight = f" @ {entry['weight']:g} kg" if entry.get("weight") else ""
    return f"{name}: {entry['sets']} x {entry['reps']}{weight}"


def describe_meal(meal):
    options = " / ".join(f"{o['label']} ({o['kcal']:g} kcal)" for o in meal["options"])
    return f"{meal['time']} {meal['name']}: {options}"


def build_changes(api, plan):
    """Checks the whole plan and returns (title, before, after, method, path, body) rows."""
    unknown = set(plan) - {"workouts", "meals", "habits"}
    if unknown:
        raise CoachError(f"Unknown section in the plan: {', '.join(sorted(unknown))}")
    workouts, meals = plan.get("workouts", {}), plan.get("meals", {})
    for date in [*workouts, *meals]:
        if parse_date(date) < dt.date.today():
            raise CoachError(f"{date} is in the past. Only today and later can be planned.")

    changes, names = [], {}
    for date, entries in sorted(workouts.items()):
        for entry in entries:
            exercise_id = entry["exerciseId"]
            if exercise_id not in names:
                names[exercise_id] = api.call("GET", f"/exercises/{urllib.parse.quote(exercise_id, safe='')}")["name"]
        if len({e["exerciseId"] for e in entries}) != len(entries):
            raise CoachError(f"{date} has the same exercise twice.")
        current = api.call("GET", f"/planner/dates/{date}")["exercises"]
        before = [describe_exercise(e, e["name"]) for e in current]
        after = [describe_exercise(e, names[e["exerciseId"]]) for e in entries]
        changes.append((f"Workout {date}", before, after, "PUT", f"/planner/dates/{date}", {"exercises": entries}))

    for date, planned in sorted(meals.items()):
        if len({m["time"] for m in planned}) != len(planned):
            raise CoachError(f"{date} has two meals at the same time.")
        current = api.call("GET", f"/diet/days/{date}")["meals"]
        # Keep the id of an unchanged meal so anything already logged stays attached.
        ids = {(m["time"], m["name"]): m["id"] for m in current}
        body = [{**m, **({"id": ids[(m["time"], m["name"])]} if (m["time"], m["name"]) in ids else {})} for m in planned]
        before, after = [describe_meal(m) for m in current], [describe_meal(m) for m in planned]
        changes.append((f"Meals {date}", before, after, "PUT", f"/admin/diet/dates/{date}", {"meals": body}))

    habits = plan.get("habits", [])
    if habits:
        existing = {h["name"].strip().lower(): h for h in api.call("GET", "/habits")}
        for habit in habits:
            old = existing.get(habit["name"].strip().lower())
            after = [f"{key}: {value}" for key, value in habit.items()]
            if old:
                before = [f"{key}: {old.get(key)}" for key in habit]
                changes.append((f"Habit {old['name']}", before, after, "PATCH", f"/habits/{old['id']}", habit))
            else:
                changes.append((f"New habit {habit['name']}", [], after, "POST", "/habits", habit))
    return changes


def apply(api, plan_path, save):
    try:
        plan = json.loads(Path(plan_path).read_text(encoding="utf-8"))
        changes = build_changes(api, plan)
    except (OSError, ValueError) as error:
        raise CoachError(f"Can't read {plan_path}: {error}") from None
    except (KeyError, TypeError, AttributeError) as error:
        raise CoachError(f"The plan is missing something or has the wrong shape: {error!r}") from None

    print(f"Thryve: {api.url}")
    for title, before, after, *_ in changes:
        print(f"\n{title}")
        for line in before or ["(nothing)"]:
            print(f"  was  {line}")
        for line in after or ["(nothing planned)"]:
            print(f"  now  {line}")

    if not save:
        print("\nPreview only. Nothing was saved. Add --yes to save.")
        return
    print()
    for index, (title, _, _, method, path, body) in enumerate(changes):
        try:
            api.call(method, path, body)
        except CoachError as error:
            left = ", ".join(change[0] for change in changes[index:])
            raise CoachError(f"{error}\nNot confirmed as saved: {left}") from None
        print(f"Saved: {title}")


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    command = commands.add_parser("review")
    command.add_argument("first")
    command.add_argument("last")
    commands.add_parser("exercises").add_argument("text")
    commands.add_parser("food").add_argument("items")
    command = commands.add_parser("apply")
    command.add_argument("plan")
    command.add_argument("--yes", action="store_true", help="save the plan instead of previewing it")
    args = parser.parse_args()

    try:
        api = Thryve(load_env(Path(__file__).resolve().parent / ".env"))
        if args.command == "apply":
            apply(api, args.plan, args.yes)
            return
        if args.command == "review":
            result = review(api, args.first, args.last)
        elif args.command == "exercises":
            result = find_exercises(api, args.text)
        else:
            try:
                items = json.loads(args.items)
            except ValueError as error:
                raise CoachError(f"The food list isn't valid JSON: {error}") from None
            result = api.call("POST", "/diet/calculate", {"items": items})
        print(json.dumps(result, indent=2, ensure_ascii=False))
    except CoachError as error:
        sys.exit(f"Error: {error}")


if __name__ == "__main__":
    main()
