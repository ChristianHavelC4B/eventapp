/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const collection = app.findCollectionByNameOrId("pbc_3135925398")

  // add field
  collection.fields.addAt(1, new Field({
    "autogeneratePattern": "",
    "hidden": false,
    "id": "text2325179448",
    "max": 0,
    "min": 0,
    "name": "participant_name",
    "pattern": "",
    "presentable": false,
    "primaryKey": false,
    "required": false,
    "system": false,
    "type": "text"
  }))

  // add field
  collection.fields.addAt(2, new Field({
    "exceptDomains": null,
    "hidden": false,
    "id": "email640144845",
    "name": "participant_email",
    "onlyDomains": null,
    "presentable": false,
    "required": false,
    "system": false,
    "type": "email"
  }))

  // add field
  collection.fields.addAt(3, new Field({
    "hidden": false,
    "id": "date1704992934",
    "max": "",
    "min": "",
    "name": "registration_date",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "date"
  }))

  // add field
  collection.fields.addAt(4, new Field({
    "cascadeDelete": true,
    "collectionId": "pbc_1687431684",
    "hidden": false,
    "id": "relation1017619067",
    "maxSelect": 1,
    "minSelect": 0,
    "name": "evant",
    "presentable": false,
    "required": false,
    "system": false,
    "type": "relation"
  }))

  return app.save(collection)
}, (app) => {
  const collection = app.findCollectionByNameOrId("pbc_3135925398")

  // remove field
  collection.fields.removeById("text2325179448")

  // remove field
  collection.fields.removeById("email640144845")

  // remove field
  collection.fields.removeById("date1704992934")

  // remove field
  collection.fields.removeById("relation1017619067")

  return app.save(collection)
})
