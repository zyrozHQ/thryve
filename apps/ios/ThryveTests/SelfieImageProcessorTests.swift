import UIKit
import XCTest
@testable import Thryve

/// Story 06-04 — a phone camera photo is shrunk and compressed to JPEG
/// before upload: well under the backend's 10MB limit, and small enough to
/// upload quickly over mobile data.
final class SelfieImageProcessorTests: XCTestCase {
    private func makeImage(width: CGFloat, height: CGFloat) -> UIImage {
        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        return UIGraphicsImageRenderer(size: CGSize(width: width, height: height), format: format).image { context in
            UIColor.systemTeal.setFill()
            context.fill(CGRect(x: 0, y: 0, width: width, height: height))
        }
    }

    private func pixelSize(of data: Data) -> CGSize? {
        guard let image = UIImage(data: data) else { return nil }
        return CGSize(width: image.size.width * image.scale, height: image.size.height * image.scale)
    }

    func testLargeImageIsScaledDownToTheMaxDimensionKeepingItsAspectRatio() throws {
        let data = try XCTUnwrap(SelfieImageProcessor.jpegData(from: makeImage(width: 4000, height: 3000), maxDimension: 1600))

        let size = try XCTUnwrap(pixelSize(of: data))
        XCTAssertEqual(size.width, 1600, accuracy: 1)
        XCTAssertEqual(size.height, 1200, accuracy: 1)
    }

    func testPortraitImageScalesByItsLongerSide() throws {
        let data = try XCTUnwrap(SelfieImageProcessor.jpegData(from: makeImage(width: 3000, height: 4000), maxDimension: 1600))

        let size = try XCTUnwrap(pixelSize(of: data))
        XCTAssertEqual(size.height, 1600, accuracy: 1)
        XCTAssertEqual(size.width, 1200, accuracy: 1)
    }

    func testSmallImageIsNeverScaledUp() throws {
        let data = try XCTUnwrap(SelfieImageProcessor.jpegData(from: makeImage(width: 800, height: 600), maxDimension: 1600))

        let size = try XCTUnwrap(pixelSize(of: data))
        XCTAssertEqual(size.width, 800, accuracy: 1)
        XCTAssertEqual(size.height, 600, accuracy: 1)
    }

    func testOutputIsJPEG() throws {
        let data = try XCTUnwrap(SelfieImageProcessor.jpegData(from: makeImage(width: 100, height: 100), maxDimension: 1600))

        XCTAssertEqual(Array(data.prefix(2)), [0xFF, 0xD8])
    }
}
