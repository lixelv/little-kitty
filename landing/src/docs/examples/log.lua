-- What the script sees, once a second. Never puts anything on
trigger("Log", function()
  local clock, media = system.clock, system.media
  print(string.format("%02d:%02d", clock.hour, clock.minute), system.apps.front, media.playback, media.medium)
  return false
end)
