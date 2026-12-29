-- Playing or paused.
trigger("Full-screen video", function()
  local media = system.media
  return media.playback ~= "none" and media.medium == "video" and media.fullscreen
end)
