/// Console logging for development only. Prints in Debug builds (the
/// `Thryve-CLI` / `Thryve-Dev` schemes, where `pnpm run ios:run` streams
/// stdout); compiles to nothing in Release, so production builds never
/// log request URLs, response bodies (the user's data) or key status.
///
/// Uses `print()`, not `os.Logger` — `devicectl --console` only streams
/// stdout/stderr (see AGENTS.md's iOS notes). `@autoclosure` means the
/// message isn't even built in Release.
@inline(__always)
func debugLog(_ message: @autoclosure () -> String) {
    #if DEBUG
    print(message())
    #endif
}
