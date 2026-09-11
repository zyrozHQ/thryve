import Foundation
import HealthKit

/// Not to be confused with `HealthRepository` (this app's own backend
/// `/api/health` check) — this one talks to Apple's on-device HealthKit
/// store for Story 01-03's Health Sync screen.
protocol HealthMetricsRepository {
    /// Requests read authorization for the metrics this screen mirrors.
    /// HealthKit deliberately never reports whether a *read* permission was
    /// actually granted or denied (privacy-by-design) — completing without
    /// throwing just means the request was presented/handled, not that it
    /// was approved. The only observable signal is whether a later fetch
    /// actually returns data.
    func requestAuthorization() async

    /// Fetches the given calendar day's values (steps/active energy summed
    /// over the whole day, resting HR the latest sample within it) —
    /// `Date()` for today. Returns an all-`nil` `HealthMetrics` (never
    /// throws) when Health is unavailable, permission was denied, or
    /// there's simply no data for that day — callers can't and shouldn't
    /// distinguish those cases (Criterion 4: never block/alter Continue).
    func fetchMetrics(for date: Date) async -> HealthMetrics
}

final class HealthKitMetricsRepository: HealthMetricsRepository {
    private let store = HKHealthStore()

    private var restingHeartRateType: HKQuantityType {
        HKQuantityType.quantityType(forIdentifier: .restingHeartRate)!
    }

    private var stepCountType: HKQuantityType {
        HKQuantityType.quantityType(forIdentifier: .stepCount)!
    }

    private var activeEnergyType: HKQuantityType {
        HKQuantityType.quantityType(forIdentifier: .activeEnergyBurned)!
    }

    func requestAuthorization() async {
        guard HKHealthStore.isHealthDataAvailable() else { return }
        let readTypes: Set<HKObjectType> = [restingHeartRateType, stepCountType, activeEnergyType]
        do {
            try await store.requestAuthorization(toShare: [], read: readTypes)
        } catch {
            print("HealthKit authorization request failed: \(error)")
        }
    }

    func fetchMetrics(for date: Date) async -> HealthMetrics {
        guard HKHealthStore.isHealthDataAvailable() else {
            return HealthMetrics(restingHeartRateBPM: nil, stepCount: nil, activeEnergyBurnedKcal: nil)
        }
        let calendar = Calendar.current
        let startOfDay = calendar.startOfDay(for: date)
        let endOfDay = calendar.date(byAdding: .day, value: 1, to: startOfDay) ?? startOfDay
        // Never query past "now" — a past day's own end-of-day is already
        // before now, and today's "end of day" hasn't happened yet.
        let end = min(endOfDay, Date())
        let interval = DateInterval(start: startOfDay, end: max(startOfDay, end))

        async let restingHR = latestQuantitySample(for: restingHeartRateType, unit: HKUnit.count().unitDivided(by: .minute()), in: interval)
        async let steps = cumulativeSum(for: stepCountType, unit: .count(), in: interval)
        async let activeEnergy = cumulativeSum(for: activeEnergyType, unit: .kilocalorie(), in: interval)
        return await HealthMetrics(restingHeartRateBPM: restingHR, stepCount: steps, activeEnergyBurnedKcal: activeEnergy)
    }

    private func latestQuantitySample(for type: HKQuantityType, unit: HKUnit, in interval: DateInterval) async -> Double? {
        await withCheckedContinuation { continuation in
            let predicate = HKQuery.predicateForSamples(withStart: interval.start, end: interval.end, options: .strictStartDate)
            let sort = NSSortDescriptor(key: HKSampleSortIdentifierStartDate, ascending: false)
            let query = HKSampleQuery(sampleType: type, predicate: predicate, limit: 1, sortDescriptors: [sort]) { _, samples, error in
                guard error == nil, let sample = samples?.first as? HKQuantitySample else {
                    continuation.resume(returning: nil)
                    return
                }
                continuation.resume(returning: sample.quantity.doubleValue(for: unit))
            }
            store.execute(query)
        }
    }

    private func cumulativeSum(for type: HKQuantityType, unit: HKUnit, in interval: DateInterval) async -> Double? {
        await withCheckedContinuation { continuation in
            let predicate = HKQuery.predicateForSamples(withStart: interval.start, end: interval.end, options: .strictStartDate)
            let query = HKStatisticsQuery(quantityType: type, quantitySamplePredicate: predicate, options: .cumulativeSum) { _, statistics, error in
                guard error == nil, let sum = statistics?.sumQuantity() else {
                    continuation.resume(returning: nil)
                    return
                }
                continuation.resume(returning: sum.doubleValue(for: unit))
            }
            store.execute(query)
        }
    }
}
