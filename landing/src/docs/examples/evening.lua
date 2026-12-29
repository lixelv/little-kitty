-- Pink headphones in the evening, the usual ones by day.
-- It only controls a thing, so there is nothing to wear it for.
local headphones = cat.thing("headphones")

trigger("Evening headphones", function()
  if system.clock.hour >= 20 then
    headphones:look("pink")
  else
    headphones:look(nil)
  end
  return false
end)
