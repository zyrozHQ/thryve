import Foundation

/// Mirrors backend/packages/shared-types' `ApiValidationErrorDetail`.
struct APIValidationErrorDetail: Decodable {
    let field: String
    let message: String
}

/// RFC 9457 Problem Details — mirrors backend/packages/shared-types'
/// `ApiProblemDetails`. Decoded directly from a non-2xx `application/problem+json`
/// body so ViewModels can branch on `status`/`detail` to show the right message.
struct APIError: Decodable, Error, LocalizedError {
    let type: String?
    let title: String
    let status: Int
    let detail: String
    let instance: String?
    let errors: [APIValidationErrorDetail]?
    let requestId: String?

    var errorDescription: String? { detail }
}

enum APIClientError: Error, LocalizedError {
    case invalidBaseURL
    case invalidResponse
    case decoding(Error)

    var errorDescription: String? {
        switch self {
        case .invalidBaseURL: "API_BASE_URL is missing or invalid — see ios/Config/Debug.xcconfig."
        case .invalidResponse: "The server returned an unexpected response."
        case let .decoding(error): "Failed to decode the response: \(error.localizedDescription)"
        }
    }
}
