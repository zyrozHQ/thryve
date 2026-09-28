import Foundation

/// Story 09-01 — the Settings screen's Profile card: avatar, name, inline
/// edit. `profile` is `nil` only on a genuine fetch failure (Criterion 1)
/// — in practice always populated post-onboarding, since the physical
/// baseline step already creates the one implicit profile document.
@Observable
@MainActor
final class ProfileCardViewModel {
    private let profileRepository: ProfileRepository

    private(set) var profile: Profile?
    private(set) var isLoading = false
    private(set) var errorMessage: String?
    private(set) var isSavingName = false
    private(set) var isUploadingAvatar = false

    init(profileRepository: ProfileRepository) {
        self.profileRepository = profileRepository
    }

    func onAppear() async {
        isLoading = true
        errorMessage = nil
        do {
            profile = try await profileRepository.fetchProfile()
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to load your profile."
        }
        isLoading = false
    }

    /// Criterion 2/4 — ignores a blank name (nothing to save) rather than
    /// overwriting a real name with an accidental empty edit.
    func updateName(_ name: String) async {
        let trimmed = name.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty, !isSavingName else { return }
        isSavingName = true
        defer { isSavingName = false }
        do {
            profile = try await profileRepository.updateProfile(UpdateProfileRequest(name: trimmed))
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to update your name."
        }
    }

    /// Criterion 2/4 — the repository's own `uploadAvatar` already handles
    /// the full presigned-URL round trip (mint URL → PUT → confirm); this
    /// just reflects the resulting `avatarUrl` back into `profile` without
    /// a full extra `GET /profile` round trip.
    func uploadAvatar(_ imageData: Data, contentType: String) async {
        guard !isUploadingAvatar, let current = profile else { return }
        isUploadingAvatar = true
        defer { isUploadingAvatar = false }
        do {
            let avatarUrl = try await profileRepository.uploadAvatar(imageData, contentType: contentType)
            profile = Profile(
                id: current.id,
                currentWeightKg: current.currentWeightKg,
                goalWeightKg: current.goalWeightKg,
                heightCm: current.heightCm,
                bodyFatPercent: current.bodyFatPercent,
                name: current.name,
                avatarUrl: avatarUrl
            )
        } catch {
            errorMessage = (error as? LocalizedError)?.errorDescription ?? "Failed to upload your photo."
        }
    }
}
