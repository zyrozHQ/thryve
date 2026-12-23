import XCTest
@testable import Thryve

/// Story 09-01's Testing Task: the Settings screen's Profile card — load,
/// inline name edit, avatar upload.
@MainActor
final class ProfileCardViewModelTests: XCTestCase {
    private final class FakeProfileRepository: ProfileRepository {
        var profileToReturn = Profile(id: "1", currentWeightKg: 78, goalWeightKg: 72, heightCm: 178, bodyFatPercent: 18, name: nil, avatarUrl: nil)
        var shouldThrowOnFetch = false
        var shouldThrowOnUpdate = false
        var shouldThrowOnUpload = false
        var avatarUrlToReturn = "https://fake-r2.example.com/avatars/new"
        private(set) var updateRequests: [UpdateProfileRequest] = []
        private(set) var uploadCallCount = 0

        func updatePhysicalBaseline(_ request: UpdatePhysicalBaselineRequest) async throws -> Profile { fatalError("not used") }

        func fetchProfile() async throws -> Profile {
            if shouldThrowOnFetch { throw APIClientError.invalidResponse }
            return profileToReturn
        }

        func updateProfile(_ request: UpdateProfileRequest) async throws -> Profile {
            updateRequests.append(request)
            if shouldThrowOnUpdate { throw APIClientError.invalidResponse }
            profileToReturn = Profile(
                id: profileToReturn.id,
                currentWeightKg: profileToReturn.currentWeightKg,
                goalWeightKg: profileToReturn.goalWeightKg,
                heightCm: profileToReturn.heightCm,
                bodyFatPercent: profileToReturn.bodyFatPercent,
                name: request.name ?? profileToReturn.name,
                avatarUrl: profileToReturn.avatarUrl
            )
            return profileToReturn
        }

        func uploadAvatar(_ imageData: Data, contentType: String) async throws -> String {
            uploadCallCount += 1
            if shouldThrowOnUpload { throw APIClientError.invalidResponse }
            return avatarUrlToReturn
        }
    }

    func testOnAppearLoadsTheProfile() async {
        let repository = FakeProfileRepository()
        repository.profileToReturn = Profile(id: "1", currentWeightKg: 78, goalWeightKg: 72, heightCm: 178, bodyFatPercent: 18, name: "Alex", avatarUrl: nil)
        let viewModel = ProfileCardViewModel(profileRepository: repository)

        await viewModel.onAppear()

        XCTAssertEqual(viewModel.profile?.name, "Alex")
        XCTAssertNil(viewModel.errorMessage)
    }

    // Criterion 1: a fetch failure surfaces an error, not a crash.
    func testOnAppearSurfacesAnErrorMessageOnFailureWithoutCrashing() async {
        let repository = FakeProfileRepository()
        repository.shouldThrowOnFetch = true
        let viewModel = ProfileCardViewModel(profileRepository: repository)

        await viewModel.onAppear()

        XCTAssertNil(viewModel.profile)
        XCTAssertNotNil(viewModel.errorMessage)
    }

    // Criterion 2/4
    func testUpdateNameSavesAndReflectsTheNewName() async {
        let repository = FakeProfileRepository()
        let viewModel = ProfileCardViewModel(profileRepository: repository)
        await viewModel.onAppear()

        await viewModel.updateName("Alex Thorne")

        XCTAssertEqual(viewModel.profile?.name, "Alex Thorne")
        XCTAssertEqual(repository.updateRequests.last?.name, "Alex Thorne")
    }

    // A blank edit shouldn't overwrite a real name with nothing.
    func testUpdateNameIgnoresABlankValue() async {
        let repository = FakeProfileRepository()
        repository.profileToReturn = Profile(id: "1", currentWeightKg: 78, goalWeightKg: 72, heightCm: 178, bodyFatPercent: 18, name: "Alex", avatarUrl: nil)
        let viewModel = ProfileCardViewModel(profileRepository: repository)
        await viewModel.onAppear()

        await viewModel.updateName("   ")

        XCTAssertEqual(viewModel.profile?.name, "Alex")
        XCTAssertTrue(repository.updateRequests.isEmpty)
    }

    // Criterion 2/4
    func testUploadAvatarReflectsTheNewUrlWithoutARefetch() async {
        let repository = FakeProfileRepository()
        repository.avatarUrlToReturn = "https://fake-r2.example.com/avatars/xyz"
        let viewModel = ProfileCardViewModel(profileRepository: repository)
        await viewModel.onAppear()

        await viewModel.uploadAvatar(Data([0x1]), contentType: "image/jpeg")

        XCTAssertEqual(viewModel.profile?.avatarUrl, "https://fake-r2.example.com/avatars/xyz")
        XCTAssertEqual(repository.uploadCallCount, 1)
    }

    func testUploadAvatarSurfacesAnErrorMessageOnFailureWithoutCrashing() async {
        let repository = FakeProfileRepository()
        repository.shouldThrowOnUpload = true
        let viewModel = ProfileCardViewModel(profileRepository: repository)
        await viewModel.onAppear()

        await viewModel.uploadAvatar(Data([0x1]), contentType: "image/jpeg")

        XCTAssertNotNil(viewModel.errorMessage)
    }
}
