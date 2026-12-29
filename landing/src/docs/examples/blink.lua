-- The lamp blinks every ten seconds: each time orders the next one
local lamp = cat.thing("my-lamp")

local function blink()
  lamp:play("blink")
  after(10, blink)
end

after(10, blink)

trigger("Blinking lamp", function()
  return true
end)
