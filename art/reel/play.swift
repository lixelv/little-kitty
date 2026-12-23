// Plays score.json with the samplers of GarageBand and Logic, faster than real time: one wav per track.
import AVFoundation

struct Note: Decodable { let t: Double; let d: Double; let n: UInt8; let v: UInt8 }
struct Track: Decodable { let name: String; let file: String; let program: UInt8?; let notes: [Note] }
struct Score: Decodable { let length: Double; let tracks: [Track] }

let args = CommandLine.arguments
let score = try JSONDecoder().decode(Score.self, from: Data(contentsOf: URL(fileURLWithPath: args[1])))
let format = AVAudioFormat(standardFormatWithSampleRate: 48000, channels: 2)!
for track in score.tracks {
  let engine = AVAudioEngine()
  let sampler = AVAudioUnitSampler()
  engine.attach(sampler)
  engine.connect(sampler, to: engine.mainMixerNode, format: format)
  try engine.enableManualRenderingMode(.offline, format: format, maximumFrameCount: 64)
  let url = URL(fileURLWithPath: track.file)
  if let program = track.program {
    try sampler.loadSoundBankInstrument(at: url, program: program, bankMSB: UInt8(kAUSampler_DefaultMelodicBankMSB), bankLSB: 0)
  } else { try sampler.loadInstrument(at: url) }
  try engine.start()
  let out = try AVAudioFile(forWriting: URL(fileURLWithPath: args[2] + "/" + track.name + ".wav"), settings: format.settings)
  let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: 64)!
  // Offs go before ons at the same moment, or a repeated note would be cut.
  var events: [(Double, Int, UInt8, UInt8)] = []
  for note in track.notes { events += [(note.t, 1, note.n, note.v), (note.t + note.d, 0, note.n, 0)] }
  events.sort { a, b in a.0 != b.0 ? a.0 < b.0 : a.1 < b.1 }
  var next = 0, peak: Float = 0
  while Double(engine.manualRenderingSampleTime) < score.length * 48000 {
    let now = Double(engine.manualRenderingSampleTime) / 48000
    while next < events.count, events[next].0 <= now + 32 / 48000 {
      let e = events[next]
      if e.1 == 1 { sampler.startNote(e.2, withVelocity: e.3, onChannel: 0) } else { sampler.stopNote(e.2, onChannel: 0) }
      next += 1
    }
    _ = try engine.renderOffline(64, to: buffer)
    for i in 0..<Int(buffer.frameLength) { peak = max(peak, abs(buffer.floatChannelData![0][i])) }
    try out.write(from: buffer)
  }
  engine.stop()
  print(track.name, "peak", peak)
}
