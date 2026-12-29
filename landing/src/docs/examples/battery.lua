-- The charge that is left, while the computer is unplugged
local battery = cat.thing("my-battery")

trigger("On battery", function()
  local power = system.battery
  if not power or power.charging then
    return false
  end
  battery:fill(power.level)
  return true
end)
