trigger("Spring", function()
  local month = system.clock.month
  return month >= 3 and month <= 5
end)
