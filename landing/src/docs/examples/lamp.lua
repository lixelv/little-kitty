-- The lamp is always worn, and it is out while there is no network
local lamp = cat.thing("my-lamp")

if not system.network.online then
  lamp:look("off")
end

on("network.lost", function()
  lamp:look("off")
end)

on("network.back", function()
  lamp:look(nil)
  after(1, function()
    if system.network.online then
      lamp:play("blink")
    end
  end)
end)

trigger("Lamp", function()
  return true
end)
