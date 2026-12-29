-- One day out of seven, chosen anew every day
local day, lucky

trigger("Lucky day", function()
  local today = system.clock.day
  if today ~= day then
    day = today
    lucky = math.random(7) == 1
  end
  return lucky
end)
