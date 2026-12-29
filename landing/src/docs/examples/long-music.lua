-- Something has been playing for half an hour without a break
local since

trigger("Long listening", function()
  if system.media.playback ~= "playing" then
    since = nil
    return false
  end
  local now = system.clock.uptime
  since = since or now
  return now - since >= 30 * 60
end)
