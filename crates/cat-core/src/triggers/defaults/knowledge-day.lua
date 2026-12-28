trigger("1 сентября", function()
  local now = system.clock
  return now.month == 9 and now.day == 1
end)
