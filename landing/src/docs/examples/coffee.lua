-- Both of these belong to the coffee alone
trigger("Morning", function()
  local hour = system.clock.hour
  return hour >= 6 and hour < 10
end)

trigger("Music", function()
  return system.media.playback == "playing"
end)
