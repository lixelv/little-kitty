-- It also runs the Wi‑Fi sign: puts it out, and when the network is back lights it green before letting it go.
local sign = cat.thing("wifi")
local green = false

local function out()
  green = false
  sign:look("off")
end

on("network.lost", out)

on("network.back", function()
  green = true
  sign:look("back")
  after(1.2, function()
    if green then
      green = false
      sign:look(nil)
    end
  end)
end)

if not system.network.online then
  out()
end

trigger("No network", function()
  return green or not system.network.online
end)
