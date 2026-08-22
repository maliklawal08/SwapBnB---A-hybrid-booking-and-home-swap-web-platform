import { useState, useCallback } from "react"
import { Upload, X, Star } from "lucide-react"

interface ImageDropzoneProps {
  images: string[]
  onImagesChange: (images: string[]) => void
  coverImage: number
  onCoverImageChange: (index: number) => void
  maxImages?: number
}

export default function ImageDropzone({
  images,
  onImagesChange,
  coverImage,
  onCoverImageChange,
  maxImages = 5,
}: ImageDropzoneProps) {
  const [dragActive, setDragActive] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true)
    } else if (e.type === "dragleave") {
      setDragActive(false)
    }
  }, [])

  const validateAndUploadFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return

    const remainingSlots = maxImages - images.length
    if (remainingSlots <= 0) {
      setError(`Maximum ${maxImages} images allowed`)
      return
    }

    const filesToUpload = Array.from(files).slice(0, remainingSlots)
    
    // Validate files
    for (const file of filesToUpload) {
      if (file.size > 5 * 1024 * 1024) {
        setError("Each image must be less than 5MB")
        return
      }
      if (!file.type.match(/^image\/(jpeg|jpg|png|gif|webp)$/)) {
        setError("Only JPEG, PNG, GIF, and WebP images are allowed")
        return
      }
    }

    setError(null)
    setUploading(true)

    try {
      const formData = new FormData()
      filesToUpload.forEach((file) => {
        formData.append("images", file)
      })

      const response = await fetch("http://localhost:5000/api/properties/upload-images", {
        method: "POST",
        credentials: "include",
        body: formData,
      })

      if (!response.ok) {
        throw new Error("Failed to upload images")
      }

      const data = await response.json()
      onImagesChange([...images, ...data.imageUrls])
    } catch (err) {
      console.error("Upload error:", err)
      setError("Failed to upload images. Please try again.")
    } finally {
      setUploading(false)
    }
  }

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setDragActive(false)

      if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
        validateAndUploadFiles(e.dataTransfer.files)
      }
    },
    [images, maxImages]
  )

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    validateAndUploadFiles(e.target.files)
  }

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index)
    onImagesChange(newImages)
    
    // Adjust cover image index if needed
    if (coverImage === index) {
      onCoverImageChange(0)
    } else if (coverImage > index) {
      onCoverImageChange(coverImage - 1)
    }
  }

  const setCover = (index: number) => {
    onCoverImageChange(index)
  }

  return (
    <div className="space-y-4">
      {/* Dropzone */}
      {images.length < maxImages && (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            dragActive
              ? "border-red-600 bg-red-50"
              : "border-gray-300 hover:border-gray-400"
          }`}
        >
          <Upload className="w-12 h-12 mx-auto mb-4 text-gray-400" />
          <p className="text-lg font-medium mb-2">
            {uploading ? "Uploading..." : "Drop images here or click to browse"}
          </p>
          <p className="text-sm text-gray-500 mb-4">
            Upload up to {maxImages} images (max 5MB each)
            <br />
            JPEG, PNG, GIF, WebP
          </p>
          <input
            type="file"
            multiple
            accept="image/jpeg,image/jpg,image/png,image/gif,image/webp"
            onChange={handleFileInput}
            disabled={uploading}
            className="hidden"
            id="file-upload"
          />
          <label
            htmlFor="file-upload"
            className={`inline-block px-6 py-2 bg-red-600 text-white rounded-lg cursor-pointer hover:bg-red-700 transition-colors ${
              uploading ? "opacity-50 cursor-not-allowed" : ""
            }`}
          >
            {uploading ? "Uploading..." : "Select Images"}
          </label>
          <p className="text-xs text-gray-400 mt-2">
            {images.length} / {maxImages} images uploaded
          </p>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      {/* Image Preview Grid */}
      {images.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold mb-3">
            Uploaded Images ({images.length})
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
            {images.map((imageUrl, index) => (
              <div
                key={index}
                className={`relative group rounded-lg overflow-hidden border-2 ${
                  coverImage === index
                    ? "border-red-600 ring-2 ring-red-600"
                    : "border-gray-200"
                }`}
              >
                <img
                  src={`http://localhost:5000${imageUrl}`}
                  alt={`Property ${index + 1}`}
                  className="w-full h-40 object-cover"
                />
                
                {/* Cover badge */}
                {coverImage === index && (
                  <div className="absolute top-2 left-2 bg-red-600 text-white px-2 py-1 rounded text-xs font-semibold flex items-center gap-1">
                    <Star className="w-3 h-3 fill-white" />
                    Cover
                  </div>
                )}

                {/* Overlay with actions */}
                <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all flex items-center justify-center gap-2">
                  {coverImage !== index && (
                    <button
                      type="button"
                      onClick={() => setCover(index)}
                      className="opacity-0 group-hover:opacity-100 bg-white text-gray-800 px-3 py-1 rounded text-sm font-medium transition-opacity hover:bg-gray-100"
                    >
                      Set as Cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => removeImage(index)}
                    className="opacity-0 group-hover:opacity-100 bg-red-600 text-white p-2 rounded-full transition-opacity hover:bg-red-700"
                    title="Remove image"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-sm text-gray-500 mt-2">
            {coverImage !== undefined && images[coverImage] && (
              <>Image {coverImage + 1} will be used as the cover image</>
            )}
          </p>
        </div>
      )}
    </div>
  )
}
