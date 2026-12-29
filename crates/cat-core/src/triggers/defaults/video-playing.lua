-- Playing or paused, in a window too.
trigger("Any video", function()
  local media = system.media
  return media.playback ~= "none" and media.medium == "video"
end)
