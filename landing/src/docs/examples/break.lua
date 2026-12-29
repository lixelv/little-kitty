-- The last five minutes of every hour
trigger("Time for a break", function()
  return system.clock.minute >= 55
end)
