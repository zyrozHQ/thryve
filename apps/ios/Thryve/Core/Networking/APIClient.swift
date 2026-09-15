import Foundation

/// `URLSession` + Swift Concurrency — no third-party HTTP library. See
/// docs/standards/ios.md's Networking section.
final class APIClient {
    private let baseURL: URL
    private let session: URLSession
    private let decoder = JSONDecoder()

    init(baseURL: URL, session: URLSession = .shared) {
        self.baseURL = baseURL
        self.session = session
    }

    /// Reads `API_BASE_URL` from Info.plist (set per-build-config via
    /// ios/Config/Debug.xcconfig) — never hardcode it in Swift source, since
    /// it's a dev-machine-specific LAN IP, not app logic.
    static var `default`: APIClient {
        guard let rawValue = Bundle.main.object(forInfoDictionaryKey: "API_BASE_URL") as? String else {
            fatalError(APIClientError.invalidBaseURL.errorDescription ?? "Missing API_BASE_URL")
        }
        print("Using API_BASE_URL: \(rawValue)")
        // `URL(relativeTo:)` treats a base URL without a trailing slash as
        // replacing its last path component rather than appending to it —
        // normalize defensively even though the xcconfig value already ends in "/".
        let normalized = rawValue.hasSuffix("/") ? rawValue : rawValue + "/"
        guard let url = URL(string: normalized) else {
            fatalError(APIClientError.invalidBaseURL.errorDescription ?? "Invalid API_BASE_URL")
        }
        return APIClient(baseURL: url)
    }

    func send<T: Decodable>(_ endpoint: Endpoint) async throws -> T {
        let (data, _) = try await perform(endpoint)
        do {
            return try decoder.decode(T.self, from: data)
        } catch {
            throw APIClientError.decoding(error)
        }
    }

    /// For endpoints with no response body to decode — `DELETE /habits/:id`'s
    /// `204 No Content` (Story 03-03). Still validates the status code and
    /// still surfaces an `APIError` for a non-2xx response, same as `send`.
    func sendNoContent(_ endpoint: Endpoint) async throws {
        _ = try await perform(endpoint)
    }

    /// Shared request-building/execution/status-check/logging — `send` and
    /// `sendNoContent` only differ in what they do with the response body.
    private func perform(_ endpoint: Endpoint) async throws -> (Data, HTTPURLResponse) {
        guard var components = URLComponents(url: baseURL.appendingPathComponent(endpoint.path), resolvingAgainstBaseURL: false) else {
            throw APIClientError.invalidBaseURL
        }
        if !endpoint.queryItems.isEmpty {
            components.queryItems = endpoint.queryItems
        }
        guard let url = components.url else {
            throw APIClientError.invalidBaseURL
        }

        var request = URLRequest(url: url)
        request.httpMethod = endpoint.method.rawValue
        if let body = endpoint.body {
            request.httpBody = body
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        }

        let (data, response) = try await session.data(for: request)
        guard let httpResponse = response as? HTTPURLResponse else {
            throw APIClientError.invalidResponse
        }

        // `print()`, not `os.Logger` — `devicectl device process launch --console`
        // (used by `pnpm run ios:run`) attaches to the process's raw stdout/stderr
        // only; it does not tap into the unified logging system `Logger` writes to,
        // so a `Logger` call here would silently never show up in that terminal.
        let bodyText = String(data: data, encoding: .utf8) ?? "<non-utf8 body, \(data.count) bytes>"
        print("\(endpoint.method.rawValue) \(url.absoluteString) -> \(httpResponse.statusCode): \(bodyText)")

        guard (200 ..< 300).contains(httpResponse.statusCode) else {
            if let problem = try? decoder.decode(APIError.self, from: data) {
                throw problem
            }
            throw APIClientError.invalidResponse
        }

        return (data, httpResponse)
    }
}
