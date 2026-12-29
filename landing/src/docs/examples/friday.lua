-- From six in the evening on Friday until Sunday ends
trigger("Weekend", function()
  local now = system.clock
  return now.weekday == 5 and now.hour >= 18 or now.weekday > 5
end)
