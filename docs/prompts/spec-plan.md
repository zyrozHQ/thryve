PROMPT TO CLAUDE:
Draft a detailed, step-by-step blueprint for building this project. Then, once you have a solid plan, break it down into small, iterative chunks that build on each other. Look at these chunks and then go another round to break it into small steps. Review the results and make sure that the steps are small enough to be implemented safely with strong testing, but big enough to move the project forward. Iterate until you feel that the steps are right sized for this project.

From here you should have the foundation to provide a series of prompts for a code-generation LLM that will implement each step in a test-driven manner. Prioritize best practices, incremental progress, and early testing, ensuring no big jumps in complexity at any stage. Make sure that each prompt builds on the previous prompts, and ends with wiring things together. There should be no hanging or orphaned code that isn't integrated into a previous step.

Make sure and separate each prompt section. Use markdown. Each prompt should be tagged as text using code tags. The goal is to output prompts, but context, etc is important as well.

You will find the spec document in the following location:
spec document - docs/specs/digital-wardrobe-spec.md

You will also find the coding standards in the following location:

frontend.md - docs/standard/frontend.md
backend.md - docs/standard/backend.md
api.md - docs/standard/api.md

When creating the plan, make sure to follow the above mentioned standards.

I have created a folder called "plan" in the following location:
plan - docs/plan

Please place the plan in this folder.