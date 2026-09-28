import PhotosUI
import SwiftUI

/// Story 09-01 — the Settings screen's Profile card: avatar (tap to replace
/// via the system photo picker), name (tap to edit inline). No reference
/// HTML exists for this screen (unlike the Planner/Library) — laid out
/// directly from `docs/spec/idea.md`'s text description ("avatar photo,
/// user's name ... with an inline edit affordance").
struct ProfileCardView: View {
    @State private var viewModel: ProfileCardViewModel
    @State private var isEditingName = false
    @State private var nameInput = ""
    @State private var selectedPhotoItem: PhotosPickerItem?
    @FocusState private var isNameFieldFocused: Bool

    init(profileRepository: ProfileRepository) {
        _viewModel = State(initialValue: ProfileCardViewModel(profileRepository: profileRepository))
    }

    var body: some View {
        HStack(spacing: Spacing.md) {
            avatarButton
            nameSection
            Spacer()
        }
        .padding(Spacing.md)
        .background(Color.thryveSurfaceContainer)
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .task { await viewModel.onAppear() }
        .task(id: selectedPhotoItem) {
            await handleSelectedPhoto()
        }
    }

    // MARK: - Criterion 2: avatar, replaceable via the system photo picker.
    // Converted to JPEG client-side regardless of the picked photo's
    // original format (HEIC, etc.) — the backend only accepts image/jpeg
    // or image/png.

    private var avatarButton: some View {
        PhotosPicker(selection: $selectedPhotoItem, matching: .images) {
            ZStack {
                avatarImage
                if viewModel.isUploadingAvatar {
                    Color.black.opacity(0.4)
                    ProgressView().tint(.white)
                }
            }
            .frame(width: 64, height: 64)
            .clipShape(Circle())
            .overlay {
                Circle().strokeBorder(Color.thryveOutline.opacity(0.3), lineWidth: 1)
            }
        }
        .buttonStyle(.plain)
    }

    @ViewBuilder
    private var avatarImage: some View {
        if let urlString = viewModel.profile?.avatarUrl, let url = URL(string: urlString) {
            AsyncImage(url: url) { image in
                image.resizable().scaledToFill()
            } placeholder: {
                Color.thryveSurfaceContainerHigh
            }
        } else {
            ZStack {
                Color.thryveSurfaceContainerHigh
                Image(systemName: "person.fill")
                    .font(.system(size: 24))
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
        }
    }

    private func handleSelectedPhoto() async {
        guard let selectedPhotoItem else { return }
        guard
            let data = try? await selectedPhotoItem.loadTransferable(type: Data.self),
            let jpegData = UIImage(data: data)?.jpegData(compressionQuality: 0.85)
        else { return }
        await viewModel.uploadAvatar(jpegData, contentType: "image/jpeg")
    }

    // MARK: - Criterion 2: name, editable inline.

    private var nameSection: some View {
        VStack(alignment: .leading, spacing: Spacing.xs) {
            if isEditingName {
                TextField("Your name", text: $nameInput)
                    .font(.thryveBodyLarge)
                    .foregroundStyle(Color.thryveOnSurface)
                    .focused($isNameFieldFocused)
                    .submitLabel(.done)
                    .onSubmit(commitName)
                    .onAppear { isNameFieldFocused = true }
            } else {
                Button(action: startEditingName) {
                    HStack(spacing: Spacing.xs) {
                        Text(viewModel.profile?.name ?? "Add your name")
                            .font(.thryveBodyLarge)
                            .foregroundStyle(viewModel.profile?.name == nil ? Color.thryveOnSurfaceVariant : Color.thryveOnSurface)
                        Image(systemName: "pencil")
                            .font(.system(size: 12))
                            .foregroundStyle(Color.thryveOnSurfaceVariant)
                    }
                }
                .buttonStyle(.plain)
            }

            if viewModel.isLoading {
                ProgressView().tint(Color.thryvePrimaryContainer)
            } else if let errorMessage = viewModel.errorMessage {
                Text(errorMessage)
                    .font(.thryveLabelCaps)
                    .foregroundStyle(Color.thryveOnSurfaceVariant)
            }
        }
    }

    private func startEditingName() {
        nameInput = viewModel.profile?.name ?? ""
        isEditingName = true
    }

    private func commitName() {
        isEditingName = false
        Task { await viewModel.updateName(nameInput) }
    }
}
