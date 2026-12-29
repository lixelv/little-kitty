-- A video is on pause: time for coffee
trigger("Film on pause", function()
  local media = system.media
  return media.medium == "video" and media.playback == "paused"
end)
