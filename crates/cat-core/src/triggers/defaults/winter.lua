trigger("Winter", function()
  local month = system.clock.month
  return month == 12 or month <= 2
end)
