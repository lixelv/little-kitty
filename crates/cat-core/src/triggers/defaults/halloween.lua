-- Три последних дня октября.
trigger("Хэллоуин", function()
  local now = system.clock
  return now.month == 10 and now.day >= 29
end)
