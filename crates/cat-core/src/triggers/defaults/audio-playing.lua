-- Только звук. На паузе гаснет.
trigger("Играет музыка", function()
  local media = system.media
  return media.playback == "playing" and media.medium == "sound"
end)
