-- All December and the first ten days of January.
trigger("New Year", function()
  local now = system.clock
  return now.month == 12 or now.month == 1 and now.day <= 10
end)
