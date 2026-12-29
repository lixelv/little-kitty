-- For a minute after the screen is unlocked
local untilWhen = 0

on("screen.unlocked", function()
  untilWhen = system.clock.uptime + 60
end)

trigger("Welcome back", function()
  return system.clock.uptime < untilWhen
end)
