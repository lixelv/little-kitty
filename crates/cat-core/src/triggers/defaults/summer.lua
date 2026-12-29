trigger("Summer", function()
  local month = system.clock.month
  return month >= 6 and month <= 8
end)
