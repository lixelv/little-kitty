-- Весь декабрь и первые десять дней января.
trigger("Новый год", function()
  local now = system.clock
  return now.month == 12 or now.month == 1 and now.day <= 10
end)
