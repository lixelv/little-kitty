-- The last three days of October.
trigger("Halloween", function()
  local now = system.clock
  return now.month == 10 and now.day >= 29
end)
