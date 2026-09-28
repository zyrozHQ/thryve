import Foundation

/// Story 09-01 (avatar) / a future Story 06-04 iOS capture flow (selfie) —
/// the raw PUT to a presigned R2 URL. Deliberately bypasses `APIClient`:
/// that client always targets *this app's own backend* (base URL + `/api`
/// prefix, JSON request/response envelope), while a presigned URL points
/// directly at Cloudflare R2 and expects the raw file bytes as the body
/// with a matching `Content-Type` header — a fundamentally different kind
/// of request, not a variant of the JSON API calls `APIClient` handles.
enum PresignedUploader {
    static func upload(_ data: Data, to url: URL, contentType: String) async throws {
        var request = URLRequest(url: url)
        request.httpMethod = "PUT"
        request.setValue(contentType, forHTTPHeaderField: "Content-Type")
        request.httpBody = data

        let (_, response) = try await URLSession.shared.data(for: request)
        guard let httpResponse = response as? HTTPURLResponse, (200 ..< 300).contains(httpResponse.statusCode) else {
            throw APIClientError.invalidResponse
        }
    }
}
