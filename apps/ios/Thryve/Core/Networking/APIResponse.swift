import Foundation

/// Mirrors backend/packages/shared-types' `ApiPaginationMeta`.
struct APIPaginationMeta: Decodable {
    let totalItems: Int
    let itemsPerPage: Int
    let totalPages: Int
    let currentPage: Int
}

/// Mirrors backend/packages/shared-types' `ApiMeta`.
struct APIMeta: Decodable {
    let pagination: APIPaginationMeta?
}

/// Decodes the `{ data, meta }` success envelope — mirrors
/// backend/packages/shared-types' `ApiSuccess<T>`. See docs/standards/api.md.
struct APIResponse<T: Decodable>: Decodable {
    let data: T
    let meta: APIMeta?
}
