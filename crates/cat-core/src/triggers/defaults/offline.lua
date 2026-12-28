-- Ещё управляет значком Wi‑Fi: гасит его, а когда сеть вернулась, зажигает зелёным и только потом отпускает.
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

trigger("Нет сети", function()
  return green or not system.network.online
end)
