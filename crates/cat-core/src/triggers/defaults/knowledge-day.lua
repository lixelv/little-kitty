trigger("September 1", function()
  local now = system.clock
  return now.month == 9 and now.day == 1
end)
