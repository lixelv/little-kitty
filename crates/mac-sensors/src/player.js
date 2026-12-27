// What "Now Playing" says, one line for each line it is asked with: playing or not, the process, the app, the app that owns it.
// macOS tells that only to its own programs, so `osascript` asks. What it is that plays is not looked at.
function run() {
  $.NSBundle.bundleWithPath("/System/Library/PrivateFrameworks/MediaRemote.framework/").load
  const request = $.NSClassFromString("MRNowPlayingRequest")
  const input = $.NSFileHandle.fileHandleWithStandardInput
  const output = $.NSFileHandle.fileHandleWithStandardOutput
  const text = (value) => (value.isNil() ? "" : ObjC.unwrap(value))
  // Nothing more comes once the cat is gone.
  while (input.availableData.length > 0) {
    let line = "-"
    try {
      const path = request.localNowPlayingPlayerPath
      const client = path.isNil() ? path : path.client
      if (!client.isNil()) line = [request.localIsPlaying ? 1 : 0, client.processIdentifier, text(client.bundleIdentifier), text(client.parentApplicationBundleIdentifier)].join("\t")
    } catch {}
    output.writeData($(line + "\n").dataUsingEncoding($.NSUTF8StringEncoding))
  }
}
