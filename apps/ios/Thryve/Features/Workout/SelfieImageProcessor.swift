import UIKit

/// Story 06-04 — shrinks and compresses a camera photo to JPEG before
/// upload. A full-resolution iPhone photo can be several MB; a selfie is
/// only ever shown at screen size, so capping the longer side keeps uploads
/// quick and well under the backend's 10MB limit.
enum SelfieImageProcessor {
    static let defaultMaxDimension: CGFloat = 1600
    static let compressionQuality: CGFloat = 0.8

    static func jpegData(from image: UIImage, maxDimension: CGFloat = defaultMaxDimension) -> Data? {
        let pixelWidth = image.size.width * image.scale
        let pixelHeight = image.size.height * image.scale
        let longerSide = max(pixelWidth, pixelHeight)
        // Never scale up — only down.
        let factor = longerSide > maxDimension ? maxDimension / longerSide : 1
        let target = CGSize(width: (pixelWidth * factor).rounded(), height: (pixelHeight * factor).rounded())

        let format = UIGraphicsImageRendererFormat()
        format.scale = 1
        // Drawing also bakes in the photo's orientation, so the uploaded
        // JPEG is upright without relying on EXIF.
        let resized = UIGraphicsImageRenderer(size: target, format: format).image { _ in
            image.draw(in: CGRect(origin: .zero, size: target))
        }
        return resized.jpegData(compressionQuality: compressionQuality)
    }
}
