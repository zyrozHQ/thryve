import Foundation

enum HTTPMethod: String {
    case get = "GET"
    case post = "POST"
    case put = "PUT"
    case patch = "PATCH"
    case delete = "DELETE"
}

/// A typed request definition — path is relative to `APIClient`'s base URL
/// (which already includes the backend's `/api` prefix). `body` is
/// pre-encoded JSON `Data` (not a generic `Encodable` property, since a
/// protocol-typed stored property can't hold that directly) — see the
/// `physicalBaseline` factory below for the encode-at-construction pattern.
struct Endpoint {
    let path: String
    let method: HTTPMethod
    let body: Data?

    init(path: String, method: HTTPMethod, body: Data? = nil) {
        self.path = path
        self.method = method
        self.body = body
    }

    static let health = Endpoint(path: "health", method: .get)

    static func physicalBaseline(_ dto: UpdatePhysicalBaselineRequest) throws -> Endpoint {
        let body = try JSONEncoder().encode(dto)
        return Endpoint(path: "profile/physical-baseline", method: .post, body: body)
    }
}
