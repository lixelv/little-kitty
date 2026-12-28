-- Играет или стоит на паузе.
trigger("Видео на весь экран", function()
  local media = system.media
  return media.playback ~= "none" and media.medium == "video" and media.fullscreen
end)
