import Foundation

enum HTTPMethod: String {
    case get = "GET"
    case post = "POST"
    case put = "PUT"
    case patch = "PATCH"
    case delete = "DELETE"
}

/// A typed request definition — path is relative to `APIClient`'s base URL
/// (which already includes the backend's `/api` prefix).
struct Endpoint {
    let path: String
    let method: HTTPMethod

    static let health = Endpoint(path: "health", method: .get)
}
