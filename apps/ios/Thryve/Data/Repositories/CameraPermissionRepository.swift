import AVFoundation
import UIKit

/// Story 06-04 — camera access, collapsed to the states the selfie flow
/// acts on differently.
enum CameraPermissionStatus: Equatable {
    /// iOS hasn't asked yet — the app can still show the system prompt.
    case notDetermined
    /// Denied, or restricted (e.g. Screen Time) — only iOS Settings can
    /// change it.
    case denied
    case authorized
    /// This device has no camera at all.
    case unavailable
}

/// Protocol so view models can be tested without real `AVCaptureDevice`.
protocol CameraPermissionRepository {
    func currentStatus() -> CameraPermissionStatus
    /// Shows the system prompt; returns whether access was granted.
    func requestAccess() async -> Bool
}

final class AVCameraPermissionRepository: CameraPermissionRepository {
    func currentStatus() -> CameraPermissionStatus {
        guard UIImagePickerController.isSourceTypeAvailable(.camera) else { return .unavailable }
        switch AVCaptureDevice.authorizationStatus(for: .video) {
        case .notDetermined: return .notDetermined
        case .authorized: return .authorized
        case .denied, .restricted: return .denied
        @unknown default: return .denied
        }
    }

    func requestAccess() async -> Bool {
        await AVCaptureDevice.requestAccess(for: .video)
    }
}
