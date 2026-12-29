-- 20 % or less, and the charger is not plugged in
trigger("Low battery", function()
  local battery = system.battery
  if not battery then
    return false
  end
  return battery.level <= 0.2 and not battery.charging
end)
