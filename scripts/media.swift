// Réduit photos et vidéos en retirant toutes les métadonnées (position GPS comprise).
// Entrée : un fichier JSON de tâches. Sortie : le résultat de chaque tâche, en JSON.
import AVFoundation
import AppKit
import Vision

struct Job: Codable { let op: String; let src: String; let out: String; let max: Int; let png: Bool }
struct Result: Codable { var width = 0; var height = 0; var focus = [50.0, 40.0]; var error: String? }

func encode(_ image: CGImage, _ job: Job) throws {
  let rep = NSBitmapImageRep(cgImage: image)
  let data = job.png ? rep.representation(using: .png, properties: [:]) : rep.representation(using: .jpeg, properties: [.compressionFactor: 0.72])
  try data!.write(to: URL(fileURLWithPath: job.out))
}

// Centre des visages, en pourcentage : sert à cadrer les vignettes.
func focus(_ image: CGImage) -> [Double] {
  let request = VNDetectFaceRectanglesRequest()
  try? VNImageRequestHandler(cgImage: image).perform([request])
  let boxes = (request.results ?? []).map(\.boundingBox)
  guard let biggest = boxes.map(\.width).max() else { return [50, 40] }
  let kept = boxes.filter { $0.width > biggest * 0.5 }
  let n = Double(kept.count)
  return [kept.map { Double($0.midX) }.reduce(0, +) / n * 100, (1 - kept.map { Double($0.midY) }.reduce(0, +) / n) * 100]
}

func image(_ job: Job) throws -> Result {
  guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: job.src) as CFURL, nil),
    let img = CGImageSourceCreateThumbnailAtIndex(source, 0, [
      kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceCreateThumbnailWithTransform: true,
      kCGImageSourceThumbnailMaxPixelSize: job.max,
    ] as CFDictionary)
  else { return Result(error: "image illisible") }
  try encode(img, job)
  return Result(width: img.width, height: img.height, focus: job.png ? [50, 50] : focus(img))
}

func poster(_ job: Job) async throws -> Result {
  let asset = AVURLAsset(url: URL(fileURLWithPath: job.src))
  let gen = AVAssetImageGenerator(asset: asset)
  gen.appliesPreferredTrackTransform = true
  gen.maximumSize = CGSize(width: job.max, height: job.max)
  let duration = try await asset.load(.duration)
  let img = try await gen.image(at: CMTimeMultiplyByFloat64(duration, multiplier: 0.2)).image
  try encode(img, job)
  return Result(width: img.width, height: img.height, focus: focus(img))
}

func video(_ job: Job) async throws -> Result {
  let asset = AVURLAsset(url: URL(fileURLWithPath: job.src))
  guard let session = AVAssetExportSession(asset: asset, presetName: AVAssetExportPreset640x480) else { return Result(error: "vidéo illisible") }
  session.metadataItemFilter = .forSharing()
  session.shouldOptimizeForNetworkUse = true
  try await session.export(to: URL(fileURLWithPath: job.out), as: .mp4)
  return Result()
}

let jobs = try JSONDecoder().decode([Job].self, from: Data(contentsOf: URL(fileURLWithPath: CommandLine.arguments[1])))
var results: [Result] = []
for job in jobs {
  do {
    switch job.op {
    case "video": results.append(try await video(job))
    case "poster": results.append(try await poster(job))
    default: results.append(try image(job))
    }
  } catch { results.append(Result(error: "\(error)")) }
}
try JSONEncoder().encode(results).write(to: URL(fileURLWithPath: CommandLine.arguments[2]))
