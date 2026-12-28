-- Играет или стоит на паузе, хоть в окне.
trigger("Любое видео", function()
  local media = system.media
  return media.playback ~= "none" and media.medium == "video"
end)
