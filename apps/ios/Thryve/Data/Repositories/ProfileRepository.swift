import Foundation

protocol ProfileRepository {
    func updatePhysicalBaseline(_ request: UpdatePhysicalBaselineRequest) async throws -> Profile

    /// Story 09-01 — the Settings screen's own read.
    func fetchProfile() async throws -> Profile

    /// Story 09-01 — a partial update (name and/or any physical-baseline field).
    func updateProfile(_ request: UpdateProfileRequest) async throws -> Profile

    /// Story 09-01 — the full presigned-URL round trip: mint a URL, PUT the
    /// image data directly to R2, then confirm. Returns the new avatar's URL.
    func uploadAvatar(_ imageData: Data, contentType: String) async throws -> String
}

struct APIProfileRepository: ProfileRepository {
    let apiClient: APIClient

    func updatePhysicalBaseline(_ request: UpdatePhysicalBaselineRequest) async throws -> Profile {
        let endpoint = try Endpoint.physicalBaseline(request)
        let response: APIResponse<Profile> = try await apiClient.send(endpoint)
        return response.data
    }

    func fetchProfile() async throws -> Profile {
        let response: APIResponse<Profile> = try await apiClient.send(.profile)
        return response.data
    }

    func updateProfile(_ request: UpdateProfileRequest) async throws -> Profile {
        let endpoint = try Endpoint.updateProfile(request)
        let response: APIResponse<Profile> = try await apiClient.send(endpoint)
        return response.data
    }

    func uploadAvatar(_ imageData: Data, contentType: String) async throws -> String {
        let urlEndpoint = try Endpoint.createAvatarUploadUrl(contentType: contentType)
        let urlResponse: APIResponse<AvatarUploadUrlResponse> = try await apiClient.send(urlEndpoint)
        guard let uploadUrl = URL(string: urlResponse.data.uploadUrl) else {
            throw APIClientError.invalidResponse
        }

        try await PresignedUploader.upload(imageData, to: uploadUrl, contentType: contentType)

        let confirmEndpoint = try Endpoint.confirmAvatarUpload(key: urlResponse.data.key)
        let confirmResponse: APIResponse<AvatarResponse> = try await apiClient.send(confirmEndpoint)
        return confirmResponse.data.avatarUrl
    }
}
