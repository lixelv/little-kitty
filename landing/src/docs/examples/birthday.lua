-- One day a year
trigger("Birthday", function()
  local today = system.clock
  return today.month == 5 and today.day == 14
end)
