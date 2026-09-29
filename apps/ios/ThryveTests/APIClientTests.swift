import XCTest
@testable import Thryve

/// Production readiness — the backend requires the shared API key in
/// `X-API-Key` on every request (except its health check).
final class APIClientTests: XCTestCase {
    /// Captures outgoing requests instead of hitting the network.
    private final class RecordingURLProtocol: URLProtocol {
        nonisolated(unsafe) static var lastRequest: URLRequest?

        override class func canInit(with request: URLRequest) -> Bool { true }
        override class func canonicalRequest(for request: URLRequest) -> URLRequest { request }

        override func startLoading() {
            Self.lastRequest = request
            let response = HTTPURLResponse(url: request.url!, statusCode: 200, httpVersion: nil, headerFields: ["Content-Type": "application/json"])!
            client?.urlProtocol(self, didReceive: response, cacheStoragePolicy: .notAllowed)
            client?.urlProtocol(self, didLoad: Data(#"{"data":{"status":"ok","db":"connected"}}"#.utf8))
            client?.urlProtocolDidFinishLoading(self)
        }

        override func stopLoading() {}
    }

    private func makeClient(apiKey: String?) -> APIClient {
        let configuration = URLSessionConfiguration.ephemeral
        configuration.protocolClasses = [RecordingURLProtocol.self]
        return APIClient(baseURL: URL(string: "https://api.example.com/api/")!, apiKey: apiKey, session: URLSession(configuration: configuration))
    }

    override func setUp() {
        RecordingURLProtocol.lastRequest = nil
    }

    func testSendsTheAPIKeyHeaderWhenConfigured() async throws {
        let _: APIResponse<HealthStatus> = try await makeClient(apiKey: "secret-key").send(.health)

        XCTAssertEqual(RecordingURLProtocol.lastRequest?.value(forHTTPHeaderField: "X-API-Key"), "secret-key")
    }

    // Local development against a backend with no key configured.
    func testOmitsTheHeaderWithNoKey() async throws {
        let _: APIResponse<HealthStatus> = try await makeClient(apiKey: nil).send(.health)

        XCTAssertNil(RecordingURLProtocol.lastRequest?.value(forHTTPHeaderField: "X-API-Key"))
    }

    // An empty value (an unset `API_KEY =` line in the config) counts as none.
    func testOmitsTheHeaderForAnEmptyKey() async throws {
        let _: APIResponse<HealthStatus> = try await makeClient(apiKey: "").send(.health)

        XCTAssertNil(RecordingURLProtocol.lastRequest?.value(forHTTPHeaderField: "X-API-Key"))
    }
}
