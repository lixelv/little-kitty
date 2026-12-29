trigger("Autumn", function()
  local month = system.clock.month
  return month >= 9 and month <= 11
end)
