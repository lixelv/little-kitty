-- For five seconds after any app is opened
local ends = 0

on("app.opened", function(id)
  print("opened", id)
  ends = system.clock.uptime + 5
end)

trigger("An app has opened", function()
  return system.clock.uptime < ends
end)
