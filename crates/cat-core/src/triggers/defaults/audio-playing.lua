-- Only sound. Off while it is paused.
trigger("Music plays", function()
  local media = system.media
  return media.playback == "playing" and media.medium == "sound"
end)
