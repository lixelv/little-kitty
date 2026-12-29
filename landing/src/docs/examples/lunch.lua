-- On weekdays from 13:00 to 13:45
local from, to = 13 * 60, 13 * 60 + 45

trigger("Lunch", function()
  local clock = system.clock
  local now = clock.hour * 60 + clock.minute
  return clock.weekday <= 5 and now >= from and now < to
end)
