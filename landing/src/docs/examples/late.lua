-- Late in the evening, and music plays
trigger("Late, and music plays", function()
  return system.clock.hour >= 23 and system.media.playback == "playing"
end)
